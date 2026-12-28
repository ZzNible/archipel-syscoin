// The autopilot checked with numbers: from the front of every island, and from the boat of the title wherever it is, to every island, calmly and fast. No bump, and it always arrives.
// node tools/pilot.mjs   Exit code 1 if a trip touches something or never ends.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { build } from './build.mjs'; import { slot } from './slot.mjs';
const nm = `pilot-${process.pid}.html`; await build(nm); await slot(); let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] }), p = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file://' + path.resolve('dist/' + nm) + '?test=1&nr=1&q=low&lang=en'); await p.waitForFunction('window.__game?.clock||window.__lastError', null, { timeout: 90000 });
const r = await p.evaluate(() => {
  const g = __game, P = g.player, W = g.world, K = Object.keys(W.isles), V = P.pos.clone(), all = []; g.ui.hideTitle?.(); g.fly(); P.autopilot(null); while (!P.solids.todo || P.solids.todo.length) P.solids.build(400);
  let where = []; const emit = P.emit.bind(P), { trails, show } = P; P.emit = (k, v) => { if (k === 'bump') where.push([P.pos.x, P.pos.y, P.pos.z].map(Math.round).join(',')); else if (k !== 'splash') emit(k, v); }; P.trails = P.show = () => {};
  const trip = (name, from, yaw, k, speed) => { P.place(from, yaw); P.speed = 16; P.y1 = undefined; P.st = 0; P.sp0 = null; let ok = false, i = 0; where = []; P.autopilot(W.isles[k].pos, () => { ok = true; }, speed ? { speed } : {}); while (!ok && i < 45 * 60) P.update(1 / 60, 100 + ++i / 60, {}); all.push({ name: `${name} > ${k}${speed ? '' : ', fast'}`, s: i / 60, ok, where }); };
  for (const a of K) for (const c of K) if (a !== c) { const I = W.isles[a], f = I.spec.face * Math.PI / 180, q = I.pos.clone().add(V.set(Math.cos(f), 0, Math.sin(f)).multiplyScalar(I.spec.r)), n = W.isles[c].pos; q.y = Math.max(13, I.pos.y + 6); for (const v of [0, 22]) trip(a, q, Math.atan2(n.x - q.x, n.z - q.z), c, v); }
  const C = g.flight.cine; for (let u = 0; u < 20; u++) { const q = C.loop.getPointAt(u / 20).clone(), f = C.loop.getTangentAt(u / 20); for (const c of K) trip('title ' + u, q, Math.atan2(f.x, f.z), c, 30); }
  Object.assign(P, { emit, trails, show }); return all;
});
const bad = r.filter(t => !t.ok || t.where.length); for (const t of bad) console.log(`${t.name}: ${t.ok ? `touches something at ${t.where.join(' and ')}` : 'never arrives'}`); console.log(`${r.length} trips, ${bad.length} faults, the longest takes ${Math.max(...r.map(t => t.s)).toFixed(0)} s`);
await b.close(); fs.rmSync('dist/' + nm, { force: true }); process.exit(bad.length ? 1 : 0);
