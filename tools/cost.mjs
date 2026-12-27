// How long one picture takes to draw, on a processor that plays the graphics card: only good to compare two versions of the same scene, run one after the other.
// node tools/cost.mjs [sea,forge,lesson,title] [--q high] [--size 640x360]
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, list = (A[0] && !A[0].startsWith('--') ? A[0] : 'sea,forge').split(','), q = opt('q', 'high'), [w, h] = opt('size', '640x360').split('x').map(Number), nm = `cost-${process.pid}.html`; await build(nm);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] }), p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('file://' + path.resolve('dist/' + nm) + `?test=1&q=${q}&lang=fr`); await p.waitForFunction('window.__game?.clock||window.__lastError', null, { timeout: 90000 }); await p.evaluate(() => { const g = __game; g.noRender = true; });
for (const k of list) {
  const r = await p.evaluate(async k => {
    const g = __game, S = { sea: () => { g.ui.hideTitle(); g.progress.seenIntro = true; g.fly(); }, forge: () => g.startLevel('forge'), lesson: () => g.startLevel('forge'), title: () => {} }; (S[k] || (() => g.startLevel(k)))(); const wait = k === 'lesson' ? 6 : 4, t0 = g.time; await new Promise(ok => { const f = () => g.time - t0 > wait ? ok() : requestAnimationFrame(f); f(); });
    const gl = g.renderer.getContext(), px = new Uint8Array(4), T = []; const old = g.loop; g.loop = () => {}; g.noRender = false; for (let i = 0; i < 9; i++) { const a = performance.now(); g.step(1 / 60, 1 / 60, true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(performance.now() - a); } g.noRender = true; g.loop = old; g.clock = performance.now(); g.renderer.setAnimationLoop?.(() => g.loop()); T.sort((x, y) => x - y); return [T[0], T[4]].map(Math.round);
  }, k); console.log(`${q} ${k} ${w}x${h}: best ${r[0]} ms · middle ${r[1]} ms`);
}
await b.close(); fs.rmSync('dist/' + nm, { force: true });
