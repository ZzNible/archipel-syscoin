// Graphics memory kept after replaying a challenge, a chapter or a move of the two-minute version several times. node tools/leak.mjs [forge,defi-forge,express3,...] [--n 4]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, nm = `leak-${process.pid}.html`; await build(nm);
const ids = (A[0] && !A[0].startsWith('--') ? A[0] : 'defi-forge,defi-phares,defi-ancre,defi-fourches,defi-jumeaux,defi-genesis,defi-pali,defi-observatoire').split(','), N = +opt('n', 4);
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] });
const p = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file://' + path.resolve('dist/' + nm) + '?test=1&nr=1&q=medium&lang=fr'); await p.waitForFunction('window.__game?.clock', null, { timeout: 60000 });
for (const id of ids) {
  const L = []; for (let i = 0; i < N; i++) L.push(await p.evaluate(id => new Promise(ok => {
    const g = __game, C = id.startsWith('defi-'), X = +(/^express(\d)$/.exec(id)?.[1] || 0), I = g.renderer.info.memory; if (C) g.startDefi(id.slice(5), { seed: 3 }); else if (X) g.express.start(X); else g.startLevel(id); g.fast = 4; const t = g.time; let shown = 0;
    const f = () => { const d = document.querySelector('#card .foot .btn'); if (C && d) d.click(); if (X) { if (g.ui.dlg) g.ui.$('#dlg').click(); else g.getHint?.()?.do?.(); } if (g.time - t < 12) return requestAnimationFrame(f); if (shown < 3) { g.noRender = false; shown++; return requestAnimationFrame(f); } g.noRender = true; g.fast = 0; g.endLevel(false); g.fly(true); setTimeout(() => ok([I.geometries, I.textures]), 300); }; f();
  }), id)); console.log(id, L.map(x => x.join('/')).join('  '), '(geometries/textures after each)');
}
await b.close(); fs.rmSync('dist/' + nm, { force: true });
