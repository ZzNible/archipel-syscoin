// How long the game takes to start, step by step. node tools/boot.mjs [--q high,medium,low] [--times 2] [--page dist/index.html] [--add '&nr']
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, nm = `boot-${process.pid}.html`, page = opt('page') || 'dist/' + nm; if (!opt('page')) await build(nm);
for (const q of opt('q', 'high,medium,low').split(',')) for (let i = 0; i < +opt('times', 1); i++) {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => console.log('ERR', e.stack));
  await p.goto('file://' + path.resolve(page) + `?test=1&q=${q}&lang=fr${opt('add') || ''}`); await p.waitForFunction('window.__game?.clock||window.__lastError', null, { timeout: 90000 });
  const r = await p.evaluate(() => { const g = __game, s = g.steps || [[100, Math.round(g.clock)]], w = g.world.steps; if (w) { const i = s.findIndex(x => x[0] === 56); s.splice(i, 0, ...w); } return { s, e: window.__lastError }; }); let t = 0; console.log(q.padEnd(7), r.s.map(([k, v]) => { const d = v - t; t = v; return `${k}: ${d}`; }).filter(x => !/: \d$/.test(x)).join('  '), ` total ${t} ms`, r.e || ''); await b.close();
}
if (!opt('page')) fs.rmSync('dist/' + nm, { force: true });
