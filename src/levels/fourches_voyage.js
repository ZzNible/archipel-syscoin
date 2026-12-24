// The last act of the chapter: Nova rides the cart that carries the payment. Three forks, no clock: at each of them the cart
// waits for an answer, and a wrong one is played to the end before the cart is put back on the right branch.
import { PAL } from '../core/kit.js';
import { Ride } from './fourches_ride.js';

const W = (...L) => L.map(w => (typeof w === 'number' ? { w } : w)), quiet = p => p.catch(() => {});
/** the line of the chapter: always the same, slow, and close to the island */
function line() {
  const legs = [], forks = [], pays = [], zones = []; let s = 0; const go = (len, o) => { legs.push({ len, ...o }); s += len; };
  const fork = (lanes, win, o) => { go(30, {}); forks.push({ s, len: 42, read: 2.6, win, lanes: lanes.map((blocks, i) => ({ side: i ? 1 : -1, blocks })), ...o }); go(42, {}); };
  go(22, { y: 14 }); pays.push({ s: s + 16, side: -1 }, { s: s + 25, side: 1 }); go(38, { y: 15.5, free: true, turn: 0.28 }); fork([W(1, 1, 1, 1, 1), W(4, 4)], 1, { key: 'v_long' }); const a = s;
  pays.push({ s: s + 14, side: 1 }, { s: s + 22, side: 1 }, { s: s + 30, side: -1 }); go(44, { y: 8.5, free: true, turn: -0.35 }); fork([W(2, 2), W(4, { w: 4, bad: true }, 4)], 0, { key: 'v_bad' }); const b = s;
  pays.push({ s: s + 14, side: -1 }, { s: s + 24, side: 1 }); go(40, { y: 13, free: true, turn: 0.3, hump: 1 }); fork([W(4, 4, 2), W(1, { w: 2, lock: true }, 1)], 1, { key: 'v_lock' }); const c = s; go(90, { y: 12, free: true }); go(40, {});
  zones.push({ type: 'quay', s0: 0, s1: 52 }, { type: 'gorge', s0: 52, s1: a + 4, in: 14, out: 16 }, { type: 'sea', s0: a + 4, s1: b }, { type: 'arches', s0: b, s1: s, pace: 10 });
  return { legs, forks, pays, zones };
}

/** o: { right(fork), wrong(fork), pay(n), sealed(n) }: what the chapter says at each step. Resolves when the payment is sealed and the cart has slowed down */
export async function voyage(ctx, o = {}) {
  const D = line(), app = ctx.app, ride = new Ride(ctx, { ...D, seed: 5, start: { phi: -2.36, r: 238, y: 14 }, blend: app.reduced ? 0.6 : 2.9, wait: true, speed: r => (r.cur ? 12.5 : 11) }); ctx._ride = ride; ride.line.show(ride.s, 110); const lay = ctx.on(() => { if (!ride.line.next()) lay(); });
  ride.shot = { a: -2.45, d: 7.8, h: 2.4, la: 0.4, lh: 1.7, side: 0, fov: 46 }; ride.cam = { ...ride.shot }; ride.gas = 0.9; ride.nova.look('camera');
  const press = d => { const f = ride.forks[ride.fi]; if (ctx.dead || !ride.go || ctx.ui.$('#card')) return; const r = ride.press(d); if (r === 'fork' && f) f.done = f.lane === f.win; }, down = e => { if (e.isPrimary && !app.input.active) press(e.clientX < innerWidth / 2 ? -1 : 1); }, key = e => { if (e.repeat) return; if (e.key === 'ArrowLeft') press(-1); else if (e.key === 'ArrowRight') press(1); };
  const dom = app.input.dom; dom.addEventListener('pointerdown', down); addEventListener('keydown', key); const off = () => { dom.removeEventListener('pointerdown', down); removeEventListener('keydown', key); }; ctx.offs.push(off);
  let sealed; const end = new Promise(r => { sealed = r; });
  Object.assign(ride.on, {
    pay(p) { ctx.sfx('ring', { pitch: ride.bank.length }); ctx.burst(ride.spot(p.from), PAL.sysLight, 14, { speed: 3 }); o.pay?.(ride.bank.length); },
    right(f) { ctx.sfx('perfect', { pitch: ride.fi * 2 }); ctx.burst(ride.car, PAL.lamp, 26, { speed: 5 }); ride.nova.emote('joy'); ride.pump = 0.6; o.right?.(f); },
    wrong(f) { ctx.mistake(f.key); o.wrong?.(f); },
    // back on the right branch: the next blocks take the payments again, and the last branch still has its lock to cross
    land(f) { const n = ride.regain(); if (n) ctx.sfx('good'); if (f.lanes[f.win].blocks.some(b => b.lock)) ctx.wait(0.5).then(() => ride.lock(f, { u: 0.98 }), () => {}); }, gate(f, c, j) { if (!c.b.lock) ctx.sfx('tick', { pitch: j }); },
    lock(n) { ctx.burst(ride.car, PAL.lock, 60, { speed: 7 }); app.post?.pulse?.(app.reduced ? 0.3 : 1); o.sealed?.(n); sealed(); },
  });
  const side = d => ctx.stage.worldToLocal(ride.C.side(ride.s + 9, d * 3.4, 1.6)).toArray();
  ctx.hint = () => { const f = ride.forks[ride.fi]; if (!ride.go) return { wait: true }; if (f?.shown && !f.state) { if (f.lane === f.win) return { wait: true }; const d = f.lanes[f.win].side; return { point: side(d), do: () => press(d) }; } const p = ride.near(-1) || ride.near(1); return p ? { point: side(p.side), do: () => press(p.side) } : { wait: true }; };
  ctx.on(() => { const f = ride.forks[ride.fi], ask = ride.go && f?.shown && !f.state && f.lane == null, p = !ask && ride.go && ride.pi < 2 ? ride.pays.slice(0, 2).find(q => !q.got && q.s > ride.s && q.s - ride.s < 9) : null; ride.tip = p ? p.side : 0; });
  await ctx.wait(app.reduced ? 0.8 : 3);
  return { ride, start() { ride.go = true; ride.shotTo(null, 1.6); ride.nova.look(null); }, end, /** the postcard: the camera turns around the cart, the sunset behind */ async bow() { off(); ctx.hint = null; ride.tip = 0; ride.done = true; ride.o.speed = r => Math.min(5, Math.max(0, (r.C.L - 36 - r.s) * 0.4)); ride.nova.look('camera'); ride.nova.emote('joy'); await quiet(ctx.wait(0.1)); ride.shotTo({ a: 2.05, d: 6.6, h: 2, la: 1, lh: 1.7, side: 0, fov: 44 }, 2.2); }, off };
}
