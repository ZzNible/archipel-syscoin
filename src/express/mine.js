// First move, at the forge: TAP. The golden pearl goes into a block, and one strike, helped by Bitcoin, hooks two blocks to two chains at once.
import { stage } from '../core/stage.js';
import { once } from '../core/stage_base.js';
import { THREE, glow } from '../core/kit.js';

import { sparks } from './shatter.js';
import { workbench, mooring } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), go = p => { p.catch(() => {}); };

/**
 * xp.read: how many of its three sentences have been read already, on the first screen or before the phone was turned. The scene goes on from there:
 * 0 or 1 our payment, alone ; 2 it is in its block, over the chain of Syscoin ; 3 the chain of Bitcoin is there too, and the first thing that moves is the fingerprint.
 * With 2 or 3 everything is in its place at once: the first screen has just shown the same picture (tools/stills.mjs, `page` and `twin`), and melts into this one
 */
export async function mine(ctx, xp) {
  const S = stage(ctx), kiln = ctx.isle.landmark, calm = ctx.app.reduced, flat = !ctx.portrait && innerHeight < 480, from = Math.max(1, xp.read), b = S.block({ kind: 'clear', n: S.num(3001), pays: 0 }); S.calm();

  if (from < 2) {
    // the first second: our payment alone in the light. Then the view opens on the block that waits for it
    const P = S.board({ at: [0, 2.7, 1.2], tall: 112, wide: 112 }), pearl = S.pearl({ r: 0.31 }).sign(1), high = P([50, 15], [50, 15]); pearl.position.copy(high); b.position.copy(P([50, 65], [50, 67])); b.open(1); b.visible = false;
    // it waits on the bench of the forge
    const H = +(b.position.y - 0.75).toFixed(2), table = S.add(workbench(H)); table.position.set(b.position.x, 0, b.position.z); table.rotation.y = ctx.portrait ? 0.10 : 0.16;
    { const near = S.board({ at: [0, 0, 0], tall: 270, wide: 250 }), o = near([50, 34], [68, 44]); S.board({ at: high.clone().sub(o).toArray(), tall: 270, wide: 250 }).look({ dur: 0, pitch: 0.06 }); }
    const told = xp.read > 0; if (!xp.seen && !told) ctx.ui.xpTitle(); xp.seen = true; await ctx.wait(0.05); /* until it is really seen */ ctx.sfx('open'); await ctx.wait(told ? 0.95 : calm ? 1.2 : 1.5); P.look({ dur: 1.7, pitch: 0.10 }); await ctx.wait(0.55); go(S.enter(b, { dur: 0.7 })); await ctx.wait(0.75); if (!told) { await ctx.say('a1'); xp.read = 1; }
    const lid = k => { b.lid.position.x += (ctx.portrait ? 0.76 : 1.22) * k; b.lid.rotation.z -= (ctx.portrait ? 0.8 : 0.34) * k; }; /* steeper on a phone, whose edge is near */ go(ctx.tween(0.4, k => { b.open(1); lid(k); }, 'io')); await pearl.into(b, { dur: 0.75 }); go(ctx.tween(0.45, k => { b.open(1 - k); lid(1 - k); }, 'io').then(() => { ctx.sfx('tick', { pitch: 5 }); return ctx.tween(0.7, k => { b.tint('sys', k); b.clear(1 - k); b.lit(0.35 * Math.sin(k * Math.PI)); }, 'io'); })); await ctx.wait(0.75);
    go(ctx.tween(0.7, k => { table.position.y = -(H + 0.4) * k; }, 'in').then(() => { table.visible = false; })); // the bench goes down into the floor, like everything that has done its work here
  } else { xp.seen = true; b.show(0, true).tint('sys', 1).clear(0); }

  // the chain of Syscoin, alone in the middle: our block comes above the last one. Then the view goes on on the orange chain, and the fingerprint of our block goes into its next block by itself
  const view = (up, x = 0, near = 1) => S.board({ at: [x, (flat ? 3.0 : 3.35) + up, 0.6], tall: 61 * near, wide: (flat ? 60 : 66) * near }), P = view(0), lens = flat ? view(-0.80, 0, 1.06) : P; // held sideways, the caption takes the bottom of the screen
  const chain = (kind, first, x, o) => { const c = S.chain({ kind, axis: 'y', first, count: 1, max: 2, at: P([x[0], 77], [x[1], 83]), ...o }); { const up = c.size * 0.5 + 0.03 - c.at.y; if (up > 0) c.at.y += up; } /* never into the floor */ c.blocks.forEach(q => { q.gone = 1; }); c.line.k(0); c.settle(); const y = c.blocks[0].position.y - c.size * 0.5; if (y > 0.12) { const m = S.add(mooring(+(c.size * 0.42).toFixed(2), +(y * 0.55).toFixed(2))), p0 = c.blocks[0].position; m.position.set(p0.x, -0.6, p0.z); c.foot = m; ctx.on(() => { const k = 1 - c.blocks[0].gone; m.visible = k > 0.01; m.position.y = -0.6 * (1 - k); c.line.u.uTail.value = 0; if (c.line.pts[0]) c.line.pts[0].set(p0.x, y * 0.53, p0.z); }); } return c; }, A = chain('sys', 3000, [24.5, 43.5], {}), B = chain('btc', 1, [72.5, 64], { size: 1.86, gap: 0.4, numbers: false }), lift = V(0, 0.44, 0);
  const theirs = S.block({ kind: 'btc', size: 1.86, pays: 5, seed: 3 }); theirs.u.uCard.value.y += 0.06; /* the fingerprint hangs clear of the pearls */ theirs.visible = false; theirs.position.copy(B.place(B.next)).add(lift);
  const near = ctx.portrait ? view(0, A.at.x * 0.18) : lens, hang = A.place(A.next).add(lift), name = (c, text, side) => S.label(c.blocks[0], '', { side: flat ? side : 'b', text }), /* at once */ there = c => { go(c.show(0)); c.wait(1); c.settle(); };
  if (from < 2) { near.look({ dur: 1.4, pitch: 0.10 }); go(ctx.move(b, hang, 1.15)); await ctx.wait(0.8); go(A.show(0.6)); A.wait(1); ctx.sfx('open'); await ctx.wait(0.45); name(A, 'Syscoin', 'l'); await ctx.say('a2'); xp.read = 2; }
  else { b.position.copy(hang); there(A); name(A, 'Syscoin', 'l'); (from < 3 ? near : ctx.portrait ? P : lens).look({ dur: 0, pitch: 0.10 }); }
  if (from < 3) { if (from === 2) await ctx.wait(0.6); if (ctx.portrait) P.look({ dur: 1.2, pitch: 0.10 }); await ctx.wait(ctx.portrait ? 0.4 : 0.1); go(B.show(0.7)); ctx.sfx('open'); await ctx.wait(0.25); go(S.enter(theirs)); B.wait(1); await ctx.wait(0.3); name(B, 'Bitcoin', 'r'); }
  else { there(B); theirs.visible = true; name(B, 'Bitcoin', 'r'); }
  const sent = (async () => { await ctx.wait(from < 3 ? 1.0 : 0.75); const t = await S.peel(b, { seed: 7, size: 0.95, to: b.position.clone().add(V(0, 1.46, 0.5)), dur: 0.7 }), p0 = t.position.clone(), p1 = theirs.slot(), m = p0.clone().lerp(p1, 0.5).add(V(0, 0.9, 0.7)), q = new THREE.QuadraticBezierCurve3(p0, m, p1); await ctx.wait(from < 3 ? 0.35 : 0.1); ctx.sfx('whoosh', { d: 0.5 }); await ctx.tween(1.1, k => { q.getPoint(k, t.position); t.scale.setScalar(1 - 0.5 * k * k); theirs.card('sys', 7, Math.max(0, k * 6 - 5)); }, 'io'); t.visible = false; ctx.sfx('good'); const seen = ctx.tween(0.4, k => theirs.lit(0.4 * Math.sin(k * Math.PI))); if (from < 3) await seen; else go(seen); })();
  if (from < 3) { await ctx.say('a2b'); xp.read = 3; } await sent;

  // the strike. On a wide screen the picture comes down a little: the hammer hangs below the words, never behind them
  (ctx.portrait ? S.board({ at: [0, 4.15, 0.6], tall: 64 }) : flat ? view(1.82, 0, 1.12) : view(0.75)).look({ dur: 0.9, pitch: 0.10 });
  const ham = S.hammer({ size: 0.95 }), top = theirs.position.clone().add(V(0, 0.83, 0)); ham.rotation.y = Math.PI; const at = top.clone().add(V(0.05, 0.94, 0)); ham.position.copy(at).y += 2.4; ctx.sfx('whoosh', { d: 0.4 }); go(ctx.tween(0.55, k => { ham.position.copy(at).y += 2.4 * (1 - k); }, 'out')); await ctx.wait(0.35);
  const off = xp.helped(ctx); await S.strike(theirs, { key: 'o1', miss: 'miss', r: 1.42, delay: 3.4, onMiss: () => go(ham.strike(top, null, { soft: true })) }); off(); ctx.ui.unsay?.(); xp.buzz(18);
  let done; ham.rest = null; await ham.strike(top, () => {
    ctx.sfx('hammer'); if (!calm) ctx.cam.shake(0.32); sparks(ctx, top, 1.5, 22); kiln.blow?.(1); go(ctx.tween(0.9, k => theirs.lit(0.75 * (1 - k)), 'out')); go(S.undial(0.5)); go(ring(ctx, S.g, top, 0.3, 2.6)); go(ring(ctx, S.g, b.position.clone().setZ(1.5), 0.8, 1.9, 0.24)); done = both();
  }, { back: false });
  /** one light, from the fingerprint to our block: the same computation is worth two */
  async function both() {
    const a = theirs.slot().setZ(theirs.position.z + 0.98), z = b.position.clone().add(V(0.5, 0.3, 0.72)), at = [a, a.clone().lerp(z, 0.5).add(V(0, 0.95, 0.5)), z], way = S.thread(at, { color: '#2f7dff', width: 0.085, seg: 48, tail: 0.5 }), core = S.thread(at, { color: '#ffffff', core: '#ffffff', width: 0.03, seg: 48, tail: 0.4 }), bead = glow('#a9d0ff', 1.5, 0); S.add(bead); for (const [l, o] of [[way, 6], [core, 7]]) { l.material.depthTest = false; l.renderOrder = o; l.go(0); } bead.renderOrder = 8;
    const c = new THREE.CatmullRomCurve3(at, false, 'centripetal'); await ctx.tween(calm ? 0.34 : 0.26, k => { way.go(k); core.go(k); c.getPointAt(k, bead.position); bead.material.opacity = 0.9 * Math.min(1, k * 5); }, 'io'); go(ctx.tween(0.5, k => { bead.material.opacity = 0.9 * (1 - k); }, 'out').then(() => bead.removeFromParent())); go(ctx.tween(0.9, k => { way.k(1 - k); core.k(1 - k); }, 'io'));
    // both hooks close in the same instant, and the same light runs down the two chains
    ctx.sfx('ring', { pitch: 5 }); go(ctx.tween(1, k => b.lit(0.7 * (1 - k)), 'out')); go(ctx.wait(0.3).then(() => { ctx.sfx('lock'); return ctx.tween(1, k => { for (const q of [A.blocks[0], B.blocks[0]]) q.lit(0.6 * (1 - k)); }, 'out'); })); await Promise.all([A.hook(b, { slide: false, dur: 0.42 }), B.hook(theirs, { slide: false, dur: 0.42, sound: 'ring' })]);
  }
  await ctx.wait(0.12); xp.pop(ctx, 'mined', P([48, 94], [54, 100])); ctx.glee(0.5); await done; go(S.leave(ham)); lens.look({ dur: 1.0, pitch: 0.10 }); await ctx.wait(0.7); await ctx.say('a3'); S.unlabel();
}
/** one fine ring that opens from a point and is gone, always as thin on the screen, with a breath of light in its middle */
export function ring(c, parent, at, r0, r1, wait = 0, { color = '#ffffff', core = 0.7, dur = 0.7, px = 1.6 } = {}) {
  const m = new THREE.Mesh(once('xp-ring', () => new THREE.PlaneGeometry(2.2, 2.2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 0 }, uP: { value: px } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA, uP; varying vec2 vP; void main(){ float r = length(vP), w = fwidth(r), d = (r - 1.0)/w, a = smoothstep(uP + 0.7, uP - 0.7, abs(d)) + (d < 0.0 ? exp(d/42.0)*0.22 : 0.0); if (a*uA < 0.004) discard; gl_FragColor = vec4(uC, min(1.0, a)*uA); }' })), f = glow(color, r1 * 1.7, 0); m.position.copy(at); f.position.copy(at); m.renderOrder = 7; f.renderOrder = 6; m.raycast = f.raycast = () => {}; m.visible = false; const end = () => { m.removeFromParent(); f.removeFromParent(); m.material.dispose(); f.material.dispose(); }; parent.add(m, f);
  return c.wait(wait).then(() => { m.visible = true; return c.tween(dur, (k, t) => { m.quaternion.copy(parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(c.app.camera.quaternion)); m.scale.setScalar(r0 + (r1 - r0) * k); m.material.uniforms.uA.value = 0.95 * (1 - t) ** 1.2; f.material.opacity = core * Math.max(0, 1 - t * 1.8); }, 'out'); }).then(end, end);
}
