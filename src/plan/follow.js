// "Follow a payment": three small payments, three real routes through the machine. At each bubble our golden pearl goes one step further, the part that works keeps its colours, and at the end the lock says that it is final.
//   ra  a payment on Core: signed, checked by a node, mined, covered, locked
//   rb  a gift to a contract on NEVM: a signed request, kept by the contract, carried by the blue twin, locked with it
//   rc  a hundred moves on zkSYS: a receipt first, then the data and the proof go down to Core, the result to NEVM, and the lock. The planned route: today it is a test network
import { THREE, G, glow } from '../core/kit.js';
import { patch } from '../core/env.js';
import { once } from '../core/stage_base.js';
import { BOOK, YES } from './machine.js';

// ---------- the small things that travel ----------
const card = (key, w, h, draw) => once(key, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return patch(new THREE.MeshStandardMaterial({ map: t, roughness: 0.24, metalness: 0 }), { rim: 0.05 }); });
/** a small plate of enamel with a picture: its edge takes the colour of the border of the picture */
export function plaque(m, w, h, d = 0.05) { const g = G.rbox(w, h, d, 0.022, 2), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = Math.min(0.995, Math.max(0.005, p.getX(i) / w + 0.5)); uv[i * 2 + 1] = Math.min(0.995, Math.max(0.005, p.getY(i) / h + 0.5)); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('color'); const o = new THREE.Mesh(g, m); o.castShadow = true; o.raycast = () => {}; o.r = h / 2; o.dispose = () => g.dispose(); return o; }
/** the contract: what it is for (a telescope), how far the goal is, and the way back of the money when it is not reached */
export const contract = () => card('pl-contract', 384, 288, (x, w, h) => {
  x.fillStyle = '#5636b4'; x.fillRect(0, 0, w, h); x.fillStyle = '#f5f1ff'; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 26); x.fill(); x.strokeStyle = '#5636b4'; x.lineWidth = 13;
  x.beginPath(); x.moveTo(160, 128); x.lineTo(122, 196); x.moveTo(172, 128); x.lineTo(210, 196); x.moveTo(166, 128); x.lineTo(166, 190); x.stroke(); x.save(); x.translate(168, 104); x.rotate(-0.42); x.fillStyle = '#5636b4'; x.beginPath(); x.roundRect(-78, -19, 98, 38, 9); x.fill(); x.fillStyle = '#7d55f0'; x.beginPath(); x.roundRect(14, -26, 74, 52, 11); x.fill(); x.fillStyle = '#ffb72e'; x.beginPath(); x.roundRect(84, -31, 15, 62, 6); x.fill(); x.restore();
  x.strokeStyle = '#8f6bfa'; x.lineWidth = 11; x.beginPath(); x.arc(310, 116, 30, -0.4, 4.1); x.stroke(); x.fillStyle = '#8f6bfa'; x.beginPath(); x.moveTo(280, 74); x.lineTo(318, 88); x.lineTo(286, 112); x.fill();
  x.fillStyle = '#d9ccff'; x.beginPath(); x.roundRect(44, 220, w - 88, 24, 12); x.fill(); x.fillStyle = '#ffb72e'; x.beginPath(); x.roundRect(44, 220, (w - 88) * 0.72, 24, 12); x.fill();
});
/** the receipt of zkSYS: a white slip with a tick */
const receipt = () => card('pl-receipt', 220, 264, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e2479f'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#e2479f'; x.beginPath(); x.arc(w / 2, 92, 48, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 15; x.beginPath(); x.moveTo(88, 94); x.lineTo(104, 111); x.lineTo(134, 75); x.stroke(); x.fillStyle = '#f3b4d8'; for (const [y, k] of [[166, 1], [194, 0.8], [222, 0.55]]) { x.beginPath(); x.roundRect(40, y, (w - 80) * k, 13, 6); x.fill(); } });

/** a tile or a proof goes down from zkSYS along its dotted way. l = the tie it follows */
async function along(J, o, l, dur = 1.3) { const a = l.a(), b = l.b(), m = a.clone().lerp(b, 0.5); a.z += 0.34; b.z += 0.42; m.z += 0.62; const w = new THREE.CatmullRomCurve3([a, m, b], false, 'centripetal'); o.position.copy(a); await J.c.tween(dur, k => { w.getPointAt(k, o.position); }, 'io'); }

export const FOLLOW = {
  // ---------- 20 SYS for Bob, on Core ----------
  async ra(J) {
    const { c, m, M, port, S } = J, core = M.rows.core, p = J.pay(), desk = m.desk(), R = M.R; m.light('you'); m.look('you');
    await J.both('ra1', () => J.sign(p));
    m.light('node', 'you'); m.look(port ? { x: 0.98, y: 4.25, w: 3.7, h: 5.6 } : { x: 2.0, y: 4.2, w: 5.4, h: 5.8 });
    await J.both('ra2', async () => { J.tag(); c.wait(0.9).then(() => m.look(port ? { x: 1.15, y: 2.75, w: 3.3, h: 3.2 } : { x: 2.3, y: 2.9, w: 4.9, h: 3.8 }, { dur: 1.5 }), () => {}); await J.glide(p, [[R + 0.35, 6.0, 0.9], [R + 0.5, 4.2, 1.15], [desk.x - 0.62, desk.y + 0.08, desk.z + 0.20]], 1.7); await c.wait(0.3); m.show(YES); c.sfx('good'); J.tag(p, 's_check', { side: 'l', cls: 'pay' }); await c.wait(1.0);
      // and passes it on: to the computer at the other end, or out of the picture on a phone
      if (!port) m.look({ x: 0, y: 2.9, w: 9.6, h: 4.2 }, { dur: 1.1 }); const ways = port ? [[[0.6, 3.1, 1.9], [-2.9, 3.5, 2.6]], [[3.0, 2.7, 1.4], [4.6, 3.3, 2.4]]] : [[[2.0, 2.2, 2.3], [-2.0, 2.2, 2.3], m.desk(0.45, 0)]]; await Promise.all(ways.map(async w => { const q = S.pearl({ r: 0.10 }); q.position.copy(desk); c.sfx('pick'); await J.glide(q, w, port ? 1.0 : 1.5, 'lin'); q.visible = false; })); if (!port) { m.hail('node'); c.sfx('tick'); } });
    const b = core.block(0), up = port || innerHeight <= 480 ? 't' : 'b'; m.light('core'); m.look('core');
    await J.both('ra3', async () => { J.tag(); await p.into(b, { dur: 0.75 }); m.show(BOOK); await c.wait(0.15); await m.mine(); J.tag(b, 's_mine', { side: 'b', cls: 'pay' }); });
    await J.both('ra4', async () => { J.tag(); await m.mine(0.95); if (!port) await m.mine(0.95); J.tag(b, 's_cover', { side: up, cls: 'pay' }); });
    m.light('core', 'sentry'); m.look(port ? { x: 0.46, y: 2.95, w: 4.7, h: 3.4 } : { x: 0.75, y: 2.9, w: 7.6, h: 3.6 });
    await J.both('ra5', async () => { J.tag(); await m.lock(b); J.tag(b, 's_final', { side: up, cls: 'good' }); c.glee(0.55); });
  },
  // ---------- 80 SYS for the telescope, on NEVM ----------
  async rb(J) {
    const { c, m, M, port, S } = J, { core, nevm } = M.rows, p = J.pay(); m.light('you'); m.look('you');
    await J.both('rb1', () => J.sign(p, 's_ask'));
    const b = nevm.block(0), twin = core.block(0), at = m.at('nevm', 0), k = S.add(plaque(contract(), 0.92, 0.69)); k.position.copy(at).add(new THREE.Vector3(0, 0.02, 0.86)); k.visible = false; m.light('nevm', 'you'); m.look(port ? { x: 0.98, y: 4.75, w: 3.7, h: 4.2 } : { x: 1.6, y: 4.75, w: 5.6, h: 4.5 });
    await J.both('rb2', async () => { J.tag(); await c.wait(0.5); c.sfx('pick'); await J.pop(k); await J.glide(p, [[M.R + 0.30, 5.7, 0.95], [at.x + 0.45, at.y + 0.95, 1.05], [at.x, at.y + 0.62, 0.95]], 1.4); c.sfx('drop'); J.tag(p, 's_held', { side: 'l', cls: 'pay' }); });
    m.light('nevm', 'core'); m.look(port ? { x: 0.86, y: 3.0, w: 4.05, h: 3.4 } : { x: 1.35, y: 3.0, w: 6.3, h: 3.6 });
    await J.both('rb3', async () => {
      J.tag(); const y = k.position.clone(); J.c.tween(0.8, q => { k.position.lerpVectors(y, at, q); k.scale.setScalar(1 - 0.72 * q); }, 'in').then(() => { k.visible = false; }, () => {}); await p.into(b, { dur: 0.8 });
      const t = S.print({ kind: 'nevm', seed: 7, size: 0.4 }), to = m.at('core', 0); t.position.copy(at); t.glow(1); c.sfx('pick'); await J.glide(t, [[at.x + 0.06, at.y - 0.35, 0.75], [to.x, to.y, 0.86]], 1.1); await c.tween(0.35, q => { t.position.z = 0.86 - 0.5 * q; t.scale.setScalar(1 - 0.35 * q); twin.card('nevm', 7, q); }, 'in'); t.visible = false; c.sfx('drop'); J.tag(twin, 's_twin', { side: 'b', cls: 'sys' });
    });
    m.look(port ? { x: 0.46, y: 3.0, w: 4.7, h: 3.4 } : { x: 0.75, y: 2.95, w: 7.6, h: 3.6 }); await J.both('rb4', async () => { J.tag(); await m.mine(); const L = M.ties.filter(l => l.part === 'nevm'); await c.tween(0.6, q => { for (const l of L) l.pulse(q); }, 'lin'); for (const l of L) l.pulse(-1); await m.mine(0.95); });
    m.light('core', 'nevm', 'sentry');
    await J.both('rb5', async () => { await m.lock(twin); J.tag(b, 's_final', { side: 't', cls: 'good' }); c.glee(0.55); });
  },
  // ---------- a hundred moves, on zkSYS ----------
  async rc(J) {
    const { c, m, M, port, S } = J, { core, nevm, zk } = M.rows, p = J.pay(), [down, over] = M.ties.filter(l => l.part === 'zk'), many = []; J.status('testnet'); m.light('you', 'zk'); m.look(port ? { x: 0.86, y: 5.6, w: 4.05, h: 3.0 } : { x: 1.0, y: 5.6, w: 6.0, h: 3.3 });
    await J.both('rc1', async () => { const g = i => { const a = i * 2.39996, r = 0.27 + 0.052 * i ** 0.82; return new THREE.Vector3(p.position.x + Math.cos(a) * r * 1.25, p.position.y + 0.16 + Math.abs(Math.sin(a)) * r * 0.62, p.position.z + 0.25 + 0.2 * Math.sin(i)); }; for (let i = 0; i < 30; i++) { const q = S.pearl({ ours: false, r: 0.062 }); q.position.copy(p.position); q.visible = false; many.push(q); } await c.wait(0.3); many.forEach((q, i) => c.wait(i * 0.035).then(() => { q.visible = true; if (i % 3 === 0) c.sfx('tick', { pitch: i / 3 }); return c.move(q, g(i), 0.4, { ease: 'back' }); }).catch(() => {})); await c.wait(1.0); await J.sign(p); });
    const b = zk.block(0), at = m.at('zk', 0), slip = S.add(plaque(receipt(), 0.40, 0.48, 0.03)); slip.visible = false; m.light('zk', 'you');
    await J.both('rc2', async () => {
      J.tag(); many.forEach((q, i) => J.glide(q, [[at.x + 0.35, at.y + 0.95, 0.75], [at.x, at.y + 0.30, 0.1]], 0.85 + i * 0.022, 'in').then(() => { q.visible = false; }, () => {})); await J.glide(p, [[at.x + 0.5, at.y + 1.0, 0.8], [at.x, at.y + 0.42, 0.1]], 1.2); c.sfx('drop'); p.visible = false; b.show(b.pays, true); b.put(1, 1);
      for (let i = 0; i < 2; i++) await m.mine(0.6, ['zk']); slip.position.copy(m.at('zk', b.at)); slip.position.z += 0.3; c.sfx('good'); J.pop(slip).catch(() => {}); await J.glide(slip, [[m.at('zk', b.at).x + 0.2, at.y + 0.6, 0.9], [M.pearl.position.x + M.position.x, 6.50, 0.10]], 1.1); J.tag(slip, 's_got', { side: 't', cls: 'zk' });
    });
    // from now on the dotted ways start from our batch, and arrive in the blocks that carry it
    const batch = zk.list.filter(q => q.at > 0 && q.at <= 4), glowing = c.on((dt, t) => { for (const q of batch) q.lit(0.26 + 0.10 * Math.sin(t * 3 + q.at)); }), home = core.block(0), aside = port ? 1 : 2; let door = null, left = 0; down.a = () => M.edge(zk, b.at + left, -1); down.b = () => M.edge(core, home.at, 1, 0.12);
    m.light('zk', 'core'); m.look(port ? { x: 0.86, y: 3.95, w: 4.05, h: 4.3 } : { x: 1.4, y: 3.95, w: 6.2, h: 4.4 });
    await J.both('rc3', async () => { J.tag(); c.vanish(slip).catch(() => {}); const t = S.print({ kind: 'zk', seed: 9, size: 0.44 }); t.glow(0.8); t.visible = false; await c.wait(0.5); t.visible = true; c.sfx('pick'); J.pop(t).catch(() => {}); await along(J, t, down); await c.tween(0.35, q => { t.position.lerp(m.at('core', 0, 0, 0, 0.2), q * 0.5); t.scale.setScalar(1 - 0.4 * q); home.card('zk', 9, q); }, 'in'); t.visible = false; c.sfx('drop'); J.tag(home, 's_data', { side: 'b', cls: 'zk', dx: port ? 46 : 0 }); await m.mine(); });
    J.status('integration'); await J.both('rc4', async () => { J.tag(); const q = S.add(glow('#ff8fd2', 0.9, 0.95)), w = S.add(new THREE.Mesh(G.oct(0.10), patch(new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffd3ee', emissiveIntensity: 1.1, roughness: 0.2 }), { rim: 0.3 }))); const off = c.on(dt => { q.position.copy(w.position); w.rotation.y += dt * 5; }); c.sfx('ring', { pitch: 12 }); await along(J, w, down, 1.2); await c.tween(0.4, k => { w.scale.setScalar(1 - k); q.material.opacity = 0.95 * (1 - k); home.lit(0.7 * Math.sin(k * Math.PI)); }, 'lin'); off(); w.visible = q.visible = false; c.sfx('good'); J.tag(home, 's_proof', { side: 'b', cls: 'zk', dx: port ? 30 : 0 }); });
    door = nevm.block(0); over.a = () => M.edge(zk, b.at, -1); over.b = () => M.edge(nevm, door.at, 1, 0); m.light('zk', 'nevm', 'core');
    await J.both('rc5', async () => { J.tag(); await c.tween(0.5, q => { left = aside * q; }); /* the first way makes room for the second one: they never cross */ const t = S.print({ kind: 'zk', seed: 21, size: 0.40 }); t.glow(0.8); c.sfx('pick'); J.pop(t).catch(() => {}); await along(J, t, over); await c.tween(0.35, q => { t.scale.setScalar(1 - 0.5 * q); door.card('zk', 21, q); }, 'in'); t.visible = false; c.sfx('drop'); await m.mine(); J.tag(door, 's_done', { side: 't', cls: 'nevm' }); });
    const twin = core.block(door.at); m.light('zk', 'nevm', 'core', 'sentry');
    await J.both('rc6', async () => { J.tag(); await m.lock(twin); await c.tween(0.9, q => { over.pulse(1 - q); for (const z of batch) z.mint(q); }, 'lin'); over.pulse(-1); J.tag(b, 's_final', { side: 't', cls: 'good' }); c.glee(0.55); }); glowing();
  },
};
FOLLOW.rc.st = 'testnet';
