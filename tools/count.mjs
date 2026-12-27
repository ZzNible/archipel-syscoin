// Draw calls and triangles of one whole frame (every pass included). node tools/count.mjs [ids or states, comma separated] [--q high,medium,low]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { build } from './build.mjs'; import { slot } from './slot.mjs'; await slot();
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, nm = `count-${process.pid}.html`; await build(nm); const ids = (A[0] && !A[0].startsWith('--') ? A[0] : 'title,sea,forge,phares,ancre,fourches,jumeaux,genesis,pali,observatoire').split(',');
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-compositing'] });
for (const q of opt('q', 'high').split(',')) {
  const p = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file://' + path.resolve('dist/' + nm) + `?test=1&nr=1&q=${q}&lang=fr`); await p.waitForFunction('window.__game?.clock', null, { timeout: 60000 });
  for (const id of ids) {
    const r = await p.evaluate(id => new Promise(ok => {
      const g = __game, I = g.renderer.info, C = id.startsWith('defi-'); g.noRender = true; if (g.mode === 'level') { g.endLevel(false); g.fly(true); } if (id === 'sea') { g.progress.seenIntro = true; g.ui.hideTitle(); g.fly(); g.player.place(g.world.isles.jumeaux.pos.clone().add({ x: 60, y: 18, z: 50 }), 3.8); } else if (C) g.startDefi(id.slice(5), { seed: 1 }); else if (id !== 'title') g.goTo(id, true);
      g.fast = 4; const t = g.time; let n = 0; const f = () => { const d = document.querySelector('#card .foot .btn'); if (C && d) d.click(); if (g.time - t < (C ? 14 : 5)) return requestAnimationFrame(f); g.fast = 0; g.noRender = false; I.autoReset = false; const each = () => { if (++n < 3) return requestAnimationFrame(each); I.reset(); requestAnimationFrame(() => { const v = { calls: I.render.calls, tris: I.render.triangles, programs: I.programs.length }; I.autoReset = true; g.noRender = true; ok(v); }); }; requestAnimationFrame(each); }; f();
    }), id); console.log(`${q} ${id}: ${r.calls} calls · ${(r.tris / 1000).toFixed(0)}k triangles · ${r.programs} programs`);
  } await p.close();
}
await b.close(); fs.rmSync('dist/' + nm, { force: true });
