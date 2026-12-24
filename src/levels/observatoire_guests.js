// The night of the comet: the keepers met on each island gather on the plaza, then lanterns rise from the whole archipelago.
import { THREE, PAL, villager } from '../core/kit.js';
import { LAMP_COL, LAMP_ORDER, lampPos } from './observatoire_monument.js';

/** same cloaks and hats as in their own chapters ; x, z: their place around the console, then the same on phones (behind it, closer together) */
const WHO = [
  ['forge', '#b4552d', 'helmet', 1.35, -6.4, 7.2, -4.7, 1.9], ['phares', '#e2a63a', 'none', 1.4, -7.1, 4.1, -4.1, 0.1], ['ancre', '#20707c', 'bun', 1.35, -6.1, 1, -3.2, -1.3], ['fourches', '#3f7a5c', 'hood', 1.32, -4.2, -1.2, -0.8, -1.6],
  ['jumeaux', '#3f63c9', 'bun', 1.35, 3.5, -1.5, 0.6, -1.7], ['jumeaux', '#8a55d6', 'hood', 1.35, 5.1, -0.2, 1.8, -1.4], ['genesis', '#17907a', 'bun', 1.4, 6.5, 2, 3.1, -0.7], ['pali', '#c4477f', 'straw', 1.35, 7.1, 5, 4.3, 0.7],
];

export function guests(ctx) {
  let joy = 0; const L = WHO.map(([k, c, hat, s, x1, z1, x2, z2], i) => { const x = ctx.portrait ? x2 : x1, z = ctx.portrait ? z2 : z1; const o = villager(c, { hat, scale: s }), f = new THREE.Group(); f.add(o); f.visible = false; ctx.add(f); return { k, f, o, x, z, i, here: false }; });
  ctx.on((dt, t) => { joy = Math.max(0, joy - dt * 0.22); for (const g of L) if (g.here) { g.o.bob(t); g.o.position.y = Math.abs(Math.sin(t * 4.6 + g.i * 1.3)) * 0.42 * Math.min(1, joy * 1.6); } });
  return {
    /** the keeper of island k runs from its lantern to the console */
    arrive(k) { const p = lampPos(LAMP_ORDER.indexOf(k)); for (const g of L) if (g.k === k) { g.f.position.set(p.x * 0.9, 0, p.z * 0.9); g.f.scale.setScalar(0.001); g.f.visible = true; g.f.rotation.y = Math.atan2(g.x - p.x, g.z - p.z); g.here = true; const y1 = g.x > 0 ? -0.5 : 0.5; ctx.move(g.f, [g.x, 0, g.z], 1 + (g.i % 3) * 0.12, { hop: 0.9, scale: 1 }).then(() => ctx.tween(0.35, k2 => { g.f.rotation.y = g.f.rotation.y + (y1 - g.f.rotation.y) * k2; }), () => {}).catch(() => {}); } },
    /** all of them turn to the sky, one after the other. az: direction of the comet, from the back of the stage */
    look(az) { joy = 1.6; for (const g of L) { const a = g.x > 0 ? -0.5 : 0.5, b = (g.x > 0 ? -1 : 1) * Math.PI - az; ctx.wait(0.2 + (g.i % 4) * 0.16).then(() => ctx.tween(0.8, k => { g.f.rotation.y = a + (b - a) * k; })).catch(() => {}); } },
  };
}

/** paper lanterns leave every island, slowly, for `dur` seconds */
export function skyLanterns(ctx, dur = 9) {
  const W = ctx.app.world.isles, v = new THREE.Vector3(), one = k => { const near = k === 'observatoire', r = near ? 12 : 17; v.set((Math.random() - 0.5) * 2 * r, 3 + Math.random() * 9, (Math.random() - 0.5) * 2 * r); W[k].stage.localToWorld(v); ctx.fx.emit(v, Math.random() < 0.62 ? PAL.lamp : LAMP_COL[k], { v: [0.5 + Math.random() * 0.9, 3.4 + Math.random() * 3.4, (Math.random() - 0.5) * 0.8], life: 8 + Math.random() * 5, size: near ? 1 + Math.random() * 0.5 : 2.4 + Math.random() * 1.6, k: 1.7, drag: 0.04 }); };
  let t = 0, a = 0; for (const k of LAMP_ORDER) for (let i = 0; i < 9; i++) one(k); const off = ctx.on(dt => { t += dt; a += dt; while (a > 0.28) { a -= 0.28; for (const k of LAMP_ORDER) one(k); } if (t > dur) off(); });
}
