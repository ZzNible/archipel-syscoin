// "What if...": four small experiments. One starts each of them with a touch, and two or three bubbles say what happens. A touch elsewhere gets an answer too.
//   xa  a payment in an old block is changed: its print is no longer the same, the chain breaks from there on, and the nodes refuse this copy
//   xb  the Sentries go quiet: blocks go on, no new lock; when they are back, one lock covers everything
//   xc  a heavier branch arrives: refused when it wants to erase a locked block, accepted after the lock
//   xd  zkSYS disappears: what each batch changed is on Core, and the nodes have a copy
import { THREE } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { Block, Links } from '../core/stage.js';
import { BOOK, NO, YES } from './machine.js';

const late = p => p.catch(() => {});

export const WHATIF = {
  // ---------- an old payment is changed ----------
  async xa(J) {
    const { c, m, M, port } = J, core = M.rows.core, n = core.n; m.light('core'); m.look(port ? { x: 0.0, y: 2.6, w: 5.3, h: 3.0 } : { x: 0.35, y: 2.6, w: 8.2, h: 3.4 }); const pads = Array.from({ length: n - 1 }, (_, i) => i + 1);
    const at = await J.ask('xa0', { want: (p, i) => p !== 'core' ? 'no_blue' : i < 1 ? 'no_old' : i < n || 'no_blue', hand: i => m.at('core', i, 0, 0, 0.45), pads, first: port ? 2 : 3, see: i => { for (const b of core.list) if (b.at) b.lit(b.at === i ? 0.4 : 0); } }), i = Math.min(at, n - 1), b = core.block(i), next = core.block(i - 1), L = core.line, whole = n - 0.2, cut = (whole - i) / whole;
    await J.both('xa1', async () => {
      await m.unlock(0.3); /* this is about prints: the lock does not stand in front of them */
      // the print of the block, which its neighbor knows too; then one payment changes, and nothing of the drawing is left
      c.sfx('ring'); await c.tween(0.55, k => { b.card('sys', 5, k); next.card('sys', 5, k * 0.8); }, 'back'); await c.wait(0.45); c.sfx('bad'); const pays = b.pays; await c.tween(0.7, k => { b.card(k > 0.5 ? 'bad' : 'sys', k > 0.5 ? 61 : 5, Math.abs(1 - 2 * k)); b.tint('bad', k); b.lit(0.5 * Math.sin(k * Math.PI)); if (k > 0.5) b.show(pays - 1, false); }, 'lin'); await c.wait(0.2); c.sfx('alarm', { v: 0.5 });
      const a = m.at('core', i, core.step / 2); c.burst(a, '#ff5a6b', 26, { speed: 4, life: 0.7 }); L.go(cut + 0.5 * core.F.size / core.step / whole * 1.02); c.cam.shake(0.18);
    });
    await J.both('xa2', async () => { for (let j = i - 1; j >= 0; j--) { const q = core.block(j), s = j % 2 ? 1 : -1; c.sfx('drop', { pitch: -j }); late(c.tween(0.45, k => { if (j) q.tint('bad', k); q.card('sys', 5, j === i - 1 ? 0.8 * (1 - k) : 0); q.rotation.z = 0.075 * s * k; q.rotation.y = 0.16 * s * k; }, 'out')); await c.wait(0.26); } });
    m.light('core', 'node'); m.look(port ? { x: 0.46, y: 2.6, w: 4.7, h: 3.0 } : { x: 0.75, y: 2.6, w: 7.6, h: 3.4 });
    await J.both('xa3', async () => {
      await c.wait(0.4); m.show(NO); m.hail('node'); c.sfx('bad', { pitch: 3 }); await c.wait(2.3); c.sfx('ring', { pitch: 7 }); L.go(1); b.card('bad', 61, 0); b.show(b.pays + 1, false); m.show(YES);
      await c.tween(0.9, k => { for (let j = i; j >= 0; j--) { const q = core.block(j), u = clamp(k * 1.8 - (i - j) * 0.8 / Math.max(1, i)); if (j) q.tint('bad', 1 - u); q.rotation.z *= 1 - u; q.rotation.y *= 1 - u; q.lit(0.5 * Math.sin(u * Math.PI)); } L.pulse(k); }, 'lin'); L.pulse(-1); for (let j = i; j > 0; j--) core.block(j).tint('sys', 1); c.sfx('good');
    });
  },
  // ---------- the Sentries go quiet ----------
  async xb(J) {
    const { c, m, M, port } = J, core = M.rows.core, wide = port ? { x: 0.42, y: 2.95, w: 4.8, h: 3.5 } : { x: 0.6, y: 2.9, w: 8.0, h: 3.7 }; m.light('core', 'nevm', 'sentry'); m.look(wide); await m.held(1);
    await J.ask('xb0', { want: p => p === 'sentry' || 'no_lamp', hand: () => m.lamp().add(new THREE.Vector3(0, 0, 0.2)) }); c.sfx('drop'); await c.tween(0.5, k => { m.awake = 1 - k; }, 'out');
    await J.both('xb1', async () => { await c.wait(0.2); await m.mine(1.0); await m.mine(1.0); });
    await J.both('xb2', async () => { const free = core.list.filter(q => q.at > 0 && m.no(q.at) > m.last); for (let i = 0; i < 2; i++) await c.tween(1.0, k => { for (const q of free) q.lit(0.55 * Math.sin(k * Math.PI)); }, 'lin'); if (!port) await m.mine(1.0); J.tag(core.block(1), 's_free', { side: 'b' }); });
    await J.both('xb3', async () => { J.tag(); c.sfx('ring', { pitch: 5 }); await c.tween(0.6, k => { m.awake = k; m.flare = k; }, 'out'); await c.wait(0.2); await m.lock(core.block(1)); J.tag(core.block(1), 's_final', { side: 'b', cls: 'good' }); c.glee(0.5); });
  },
  // ---------- a heavier branch arrives ----------
  async xc(J) {
    const { c, m, M, port, S } = J, { core, nevm } = M.rows, two = port ? 1 : 2, s = core.F.size, st = core.step, y0 = 1.30, z0 = 1.42;
    m.light('core', 'sentry'); m.look(port ? { x: 0.30, y: 2.25, w: 5.0, h: 3.2 } : { x: 0.35, y: 2.3, w: 8.2, h: 3.7 }); const held = await m.held(two + 1);
    // the other version of the last blocks: as many, but they took more work
    const g = S.add(new THREE.Group()), B = Array.from({ length: two }, (_, i) => { const q = S.cast(new Block({ kind: 'bad', size: s, pays: 5, heavy: 1, seed: 40 + i * 3 })); q.thread('x'); q.position.x = i * st; g.add(q); return q; }), line = new Links({ size: s, color: '#ff4a5e', cut: () => B }); g.add(line); const tail = k => line.set([new THREE.Vector3(-st * 0.72 * k, 0, 0), new THREE.Vector3((two - 1) * st + 0.01, 0, 0)]); tail(1); const put = (x, y, z) => g.position.set(x, y, z);
    const rest = m.at('core', port ? 0.9 : 1.6).x; put(rest + 3.4, y0 - 0.15, z0 + 0.4); c.sfx('dock'); await c.tween(0.9, k => put(rest + 3.4 * (1 - k), y0 - 0.15 * (1 - k), z0), 'out'); const float = c.on((dt, t) => { if (!J.fixed) g.position.y = y0 + 0.04 * Math.sin(t * 2); }); for (const q of B) c.item(q, { onTap: () => J.touch?.('red'), onHover: v => q.lit(v ? 0.3 : 0) });
    await J.ask('xc0', { want: p => p === 'red' || 'no_red', hand: () => S.where(B.at(-1)).add(new THREE.Vector3(0, 0, 0.45)) }); J.fixed = true; const lx = () => core.place(held.at).x;
    await J.both('xc1', async () => {
      // it wants to hook on before the lock: the lock answers
      const a = g.position.clone(), hit = new THREE.Vector3(lx() - 0.1, y0 + 0.42, z0 - 0.25); c.sfx('whoosh', { d: 0.4 }); await c.tween(0.9, k => g.position.lerpVectors(a, hit, k), 'io'); c.sfx('bad'); c.cam.shake(0.35); c.burst(m.at('core', held.at, 0, -0.1, 0.55), '#4fe3b5', 34, { speed: 5, life: 0.8 }); held.lit(0.6); m.flare = 1; J.tag(B.at(-1), 's_no', { side: 'b', cls: 'bad' });
      const back = new THREE.Vector3(rest, y0, z0); await c.tween(0.7, k => { g.position.lerpVectors(hit, back, k); g.rotation.z = -0.10 * Math.sin(k * Math.PI); held.lit(0.6 * (1 - k)); }, 'out');
    });
    await J.both('xc2', async () => {
      J.tag(); const a = g.position.clone(), first = core.place(held.at - 1), over = new THREE.Vector3(first.x, first.y - 0.10, 1.30), lost = core.list.filter(q => q.at > 0 && q.at < held.at), pals = nevm.list.filter(q => q.at > 0 && q.at < held.at); c.sfx('whoosh', { d: 0.4 }); await c.tween(0.9, k => g.position.lerpVectors(a, over, k), 'io');
      // the last blue blocks give up their place, and their violet twins with them
      c.sfx('drop'); await c.tween(0.7, k => { for (const q of lost) { q.tint('old', k); q.fade(k); q.position.y = -0.5 * k * k; q.rotation.z = 0.25 * k; } for (const q of pals) { q.tint('old', k); q.fade(k * 0.85); } }, 'in'); const from = g.position.clone(); await c.tween(0.55, k => { g.position.lerpVectors(from, first, k); for (const q of B) q.heavy(1 - k * 0.999); tail(1 - k * 0.6); }, 'io'); c.sfx('lock'); g.visible = false;
      for (const q of lost) { q.rotation.z = q.position.y = 0; q.tint('bad', 1); } core.lay(); core.line.pulse(0.5); await c.tween(1.0, k => { for (const q of lost) { q.tint('sys', k); q.lit(0.5 * Math.sin(k * Math.PI)); } for (const q of pals) { q.fade(0.85 * (1 - k)); q.tint('nevm', k); } core.line.pulse(k); }, 'io'); core.line.pulse(-1); c.sfx('good'); J.tag(core.block(1), 's_yes', { side: 'b', cls: 'good' });
    }); float();
  },
  // ---------- zkSYS disappears ----------
  async xd(J) {
    const { c, m, M, port, S } = J, { core, zk } = M.rows, L = core.list.filter(q => q.at > 0 && q.at < (port ? 3 : 5)), ties = M.ties.filter(l => l.part === 'zk'); J.status('testnet'); m.light('zk', 'core'); m.look(port ? { x: 0.86, y: 3.9, w: 4.05, h: 4.4 } : { x: 1.2, y: 3.9, w: 6.6, h: 4.6 });
    await c.tween(0.6, k => { for (const q of L) q.card('zk', 9 + m.no(q.at) * 1.7, k); }, 'back');
    await J.ask('xd0', { want: p => p === 'zk' || 'no_pink', hand: () => m.at('zk', 2, 0, 0, 0.25) });
    await J.both('xd1', async () => {
      c.sfx('alarm', { v: 0.6 }); for (const l of ties) l.off = true; await c.tween(1.0, k => { zk.known = 1 - k; zk.lay(); for (const q of zk.list) { if (q.at) q.lit(0); q.fade(Math.max(q.u.uFade.value, 0.55 * k)); } zk.line.k(1 - 0.85 * k); }, 'in'); m.light('core'); m.look(port ? { x: 0.86, y: 3.1, w: 4.05, h: 3.5 } : { x: 1.2, y: 3.2, w: 6.6, h: 4.0 });
      await c.wait(0.4); for (const q of L) { c.sfx('ring', { pitch: q.at * 2 }); late(c.tween(0.8, k => q.lit(0.55 * Math.sin(k * Math.PI)), 'lin')); await c.wait(0.18); } J.tag(L.find(q => q.at === 1), 's_data', { side: 'b', cls: 'zk', dx: port ? 60 : 0 });
    });
    m.light('core', 'node'); m.look(port ? { x: 0.46, y: 2.6, w: 4.7, h: 3.2 } : { x: 0.9, y: 2.7, w: 7.6, h: 3.6 });
    await J.both('xd2', async () => {
      J.tag(); const all = []; L.sort((a, b) => a.at - b.at).forEach((q, i) => { const t = S.print({ kind: 'zk', seed: 9 + m.no(q.at) * 1.7, size: 0.36 }), a = m.at('core', q.at, 0, 0.02, 0.45), pc = port || i % 2 === 0 ? m.pcs.length - 1 : 0, d = m.desk(0.20, pc); t.position.copy(a); t.visible = false; t.glow(0.7); all.push(c.wait(0.2 + i * 0.32).then(async () => { t.visible = true; c.sfx('pick', { pitch: i }); await J.glide(t, [[(a.x + d.x) / 2, a.y - 0.45, 1.75], [d.x, d.y, d.z + 0.4], d], 1.25); t.visible = false; c.sfx('tick', { pitch: i * 3 }); })); }); await Promise.all(all); m.show(YES); m.hail('node'); c.sfx('good');
    });
    await J.both('xd3', async () => { const old = [...L].sort((a, b) => b.at - a.at)[0]; await c.wait(0.4); await c.tween(1.4, k => { old.card('old', 9 + m.no(old.at) * 1.7, 1); old.lit(0.3 * Math.sin(k * Math.PI)); }, 'lin'); m.hail('node'); });
    m.show(BOOK);
  },
};
WHATIF.xd.st = 'testnet';
